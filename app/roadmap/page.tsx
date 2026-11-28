import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";
import { prisma } from "../../lib/prisma";
import RoadmapClient, { Roadmap } from "./RoadmapClient";

export default async function RoadmapPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const secret = process.env.JWT_SECRET;

  if (!token || !secret) {
    redirect("/login");
  }

  let userId: string;

  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded === "string" || typeof decoded.userId !== "string") {
      redirect("/login");
    }
    userId = decoded.userId;
  } catch {
    redirect("/login");
  }

  const roadmaps = await prisma.learningRoadmap.findMany({
    where: { userId },
    select: {
      id: true,
      title: true,
      skill: true,
      level: true,
      durationDays: true,
      courseTitle: true,
      courseProvider: true,
      tasks: {
        select: {
          id: true,
          title: true,
          description: true,
          dayNumber: true,
          isCompleted: true,
          questNumber: true,
          questName: true,
          xpReward: true,
        },
        orderBy: { dayNumber: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return <RoadmapClient initialRoadmaps={roadmaps as Roadmap[]} />;
}
