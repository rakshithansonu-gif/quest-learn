import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "../../../../../lib/prisma";

type Params = {
  params: Promise<{
    roadmapId: string;
  }>;
};

type TavilyResult = {
  title?: string;
  url?: string;
  content?: string;
};

// GET: Fetch saved learning resources
export async function GET(
  request: Request,
  { params }: Params
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string"
    ) {
      return NextResponse.json(
        { message: "Invalid session." },
        { status: 401 }
      );
    }

    const { roadmapId } = await params;

    const roadmap = await prisma.learningRoadmap.findFirst({
      where: {
        id: roadmapId,
        userId: decoded.userId,
      },
    });

    if (!roadmap) {
      return NextResponse.json(
        { message: "Roadmap not found." },
        { status: 404 }
      );
    }

    const resources = await prisma.learningResource.findMany({
      where: { roadmapId },
      orderBy: [
        { dayNumber: "asc" },
        { createdAt: "desc" },
      ],
    });

    return NextResponse.json({ resources });
  } catch (error) {
    console.error("Fetch resources error:", error);

    return NextResponse.json(
      { message: "Unable to fetch learning resources." },
      { status: 500 }
    );
  }
}

// POST: Discover resources according to each day's learning task
export async function POST(
  request: Request,
  { params }: Params
) {
  try {
    // 1. Authenticate user
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string"
    ) {
      return NextResponse.json(
        { message: "Invalid session." },
        { status: 401 }
      );
    }

    // 2. Fetch roadmap and its daily tasks
    const { roadmapId } = await params;

    const roadmap = await prisma.learningRoadmap.findFirst({
      where: {
        id: roadmapId,
        userId: decoded.userId,
      },
      include: {
        tasks: {
          orderBy: {
            dayNumber: "asc",
          },
        },
      },
    });

    if (!roadmap) {
      return NextResponse.json(
        { message: "Roadmap not found." },
        { status: 404 }
      );
    }

    if (roadmap.tasks.length === 0) {
      return NextResponse.json(
        { message: "No daily tasks found for this roadmap." },
        { status: 400 }
      );
    }

    // 3. Check Tavily API key
    const apiKey = process.env.TAVILY_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { message: "Tavily API key is missing." },
        { status: 500 }
      );
    }

    // 4. Fetch existing resources to avoid duplicates
    const existingResources =
      await prisma.learningResource.findMany({
        where: { roadmapId },
        select: { url: true },
      });

    const existingUrls = new Set(
      existingResources.map((resource) => resource.url)
    );

    const resourcesToSave: {
      roadmapId: string;
      title: string;
      url: string;
      type: string;
      description: string;
      dayNumber: number;
    }[] = [];

    // 5. Prepare a search for each daily task
    const tasks = roadmap.tasks;

    const searchTask = async (
      task: (typeof tasks)[number],
      index: number
    ) => {
      const previousTask = tasks[index - 1];
      const nextTask = tasks[index + 1];

      const query = `
        Find free-to-access educational learning materials
        for ${roadmap.skill} at ${roadmap.level} level.

        Today's topic:
        ${task.title}

        Today's task description:
        ${task.description || "Learn and understand this topic."}

        Previous learning topic:
        ${previousTask?.title || "Basic introduction and prerequisites"}

        Next learning topic:
        ${nextTask?.title || "Practice and revision"}

        Find resources that explain today's topic clearly
        and build on the previous topic.

        Include reliable official documentation,
        educational websites, free courses,
        articles, tutorials, practical guides,
        and educational videos where relevant.

        Prioritize materials that can be accessed and
        studied without payment.
        Do not assume a certificate is free unless
        the provider explicitly confirms it.
      `.replace(/\s+/g, " ").trim();

      try {
        const response = await fetch(
          "https://api.tavily.com/search",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              query,
              search_depth: "basic",
              max_results: 2,
              include_answer: false,
            }),
          }
        );

        if (!response.ok) {
          console.error(
            `Search failed for Day ${task.dayNumber}:`,
            response.status
          );

          return [];
        }

        const data = await response.json();

        return (data.results || []).map(
          (result: TavilyResult) => ({
            title: result.title || "Learning Material",
            url: result.url || "",
            description: result.content || "",
            type: "Learning Material",
            dayNumber: task.dayNumber,
          })
        );
      } catch (error) {
        console.error(
          `Error searching Day ${task.dayNumber}:`,
          error
        );

        return [];
      }
    };

    // 6. Process searches in batches of five
    for (let i = 0; i < tasks.length; i += 5) {
      const batch = tasks.slice(i, i + 5);

      const batchResults = await Promise.all(
        batch.map((task) =>
          searchTask(task, tasks.indexOf(task))
        )
      );

      const results = batchResults.flat();

      // 7. Validate URLs and remove duplicates
      for (const resource of results) {
        try {
          const url = new URL(resource.url);

          if (
            (url.protocol !== "https:" &&
              url.protocol !== "http:") ||
            existingUrls.has(resource.url)
          ) {
            continue;
          }

          existingUrls.add(resource.url);

          resourcesToSave.push({
            roadmapId,
            title: resource.title,
            url: resource.url,
            type: resource.type,
            description: resource.description.slice(0, 1000),
            dayNumber: resource.dayNumber,
          });
        } catch {
          continue;
        }
      }
    }

    // 8. Save discovered resources
    if (resourcesToSave.length > 0) {
      await prisma.learningResource.createMany({
        data: resourcesToSave,
      });
    }

    // 9. Fetch all saved resources
    const resources = await prisma.learningResource.findMany({
      where: { roadmapId },
      orderBy: [
        { dayNumber: "asc" },
        { createdAt: "desc" },
      ],
    });

    return NextResponse.json({
      message:
        resourcesToSave.length > 0
          ? "Daily learning resources discovered successfully!"
          : "No new resources found. Existing resources are still available.",
      newResources: resourcesToSave.length,
      totalResources: resources.length,
      resources,
    });
  } catch (error) {
    console.error("Resource discovery error:", error);

    return NextResponse.json(
      {
        message:
          "Something went wrong while discovering learning resources.",
      },
      { status: 500 }
    );
  }
}