import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "../../../../lib/prisma";

type Params = {
  params: Promise<{
    roadmapId: string;
  }>;
};

type TavilyResult = {
  title: string;
  url: string;
  content: string;
};

async function searchTavily(query: string): Promise<TavilyResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;

  if (!apiKey) {
    throw new Error("TAVILY_API_KEY is missing.");
  }

  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: "advanced",
      max_results: 10,
      include_answer: false,
    }),
  });

  if (!response.ok) {
    throw new Error("Tavily search failed.");
  }

  const data = await response.json();

  return data.results || [];
}

function getResourceType(title: string, url: string): string {
  const text = `${title} ${url}`.toLowerCase();

  if (
    text.includes("youtube.com") ||
    text.includes("youtu.be") ||
    text.includes("video")
  ) {
    return "Video";
  }

  if (
    text.includes("documentation") ||
    text.includes("docs.") ||
    text.includes("/docs")
  ) {
    return "Documentation";
  }

  if (
    text.includes("tutorial") ||
    text.includes("article") ||
    text.includes("guide")
  ) {
    return "Article";
  }

  return "Website";
}

// GET: Fetch resources for a roadmap
export async function GET(
  request: Request,
  { params }: Params
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in." },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET!
    ) as { userId: string };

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
      where: {
        roadmapId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      totalResources: resources.length,
      resources,
    });
  } catch (error) {
    console.error("Fetch resources error:", error);

    return NextResponse.json(
      { message: "Unable to fetch learning resources." },
      { status: 500 }
    );
  }
}

// POST: Generate resources once for a roadmap
export async function POST(
  request: Request,
  { params }: Params
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in." },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET!
    ) as { userId: string };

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

    // Do not generate duplicate resources
    const existingResources =
      await prisma.learningResource.findMany({
        where: { roadmapId },
        orderBy: { createdAt: "desc" },
      });

    if (existingResources.length > 0) {
      return NextResponse.json({
        message: "Resources have already been generated.",
        totalResources: existingResources.length,
        resources: existingResources,
      });
    }

    // First priority: free certifications
    const certificationResults = await searchTavily(
      `Best genuinely free ${roadmap.skill} certifications.
       Include courses where both learning and certificate are free.
       Prefer official providers and recognized platforms.
       Avoid paid certificates and misleading free trials.`
    );

    const freeCertificationResults = certificationResults.filter(
      (item) => {
        const text = `${item.title} ${item.content}`.toLowerCase();

        return (
          text.includes("free certificate") ||
          text.includes("free certification") ||
          text.includes("certificate at no cost") ||
          text.includes("certification at no cost")
        );
      }
    );

    let selectedResources: TavilyResult[] = [];
    let certificationMode = false;

    if (freeCertificationResults.length > 0) {
      selectedResources = freeCertificationResults.slice(0, 5);
      certificationMode = true;
    } else {
      // Fallback: high-quality free learning resources
      const learningResults = await searchTavily(
        `Best free high-quality learning resources for ${roadmap.skill}.
         Find official documentation, educational websites,
         useful articles, tutorials and videos.
         Prefer beginner-friendly and reliable resources.
         Do not include paid courses.`
      );

      selectedResources = learningResults.slice(0, 5);
    }

    // Remove duplicate and invalid URLs
    const uniqueResources = selectedResources.filter(
      (item, index, self) => {
        try {
          new URL(item.url);

          return (
            self.findIndex((other) => other.url === item.url) === index
          );
        } catch {
          return false;
        }
      }
    );

    const resourcesToSave = uniqueResources.slice(0, 5);

    if (resourcesToSave.length === 0) {
      return NextResponse.json({
        message: "No suitable resources were found. Try again later.",
        totalResources: 0,
        resources: [],
      });
    }

    const savedResources = await prisma.learningResource.createMany({
      data: resourcesToSave.map((item) => ({
        roadmapId,
        title: item.title,
        url: item.url,
        type: certificationMode
          ? "Certification"
          : getResourceType(item.title, item.url),
        description: certificationMode
          ? `${item.content.slice(0, 350)} Check the provider's current course and certificate fees before enrolling.`
          : item.content.slice(0, 400),
      })),
    });

    const resources = await prisma.learningResource.findMany({
      where: { roadmapId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      message: certificationMode
        ? "Certification resources generated successfully."
        : "Free learning resources generated successfully.",
      totalResources: savedResources.count,
      resources,
    });
  } catch (error) {
    console.error("Generate resources error:", error);

    return NextResponse.json(
      { message: "Unable to generate learning resources." },
      { status: 500 }
    );
  }
}