CREATE INDEX IF NOT EXISTS "LearningRoadmap_userId_createdAt_idx"
ON "LearningRoadmap"("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "RoadmapTask_roadmapId_dayNumber_idx"
ON "RoadmapTask"("roadmapId", "dayNumber");

CREATE INDEX IF NOT EXISTS "LearningResource_roadmapId_dayNumber_idx"
ON "LearningResource"("roadmapId", "dayNumber");

CREATE INDEX IF NOT EXISTS "UserCourse_userId_createdAt_idx"
ON "UserCourse"("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "LearningSession_courseId_date_idx"
ON "LearningSession"("courseId", "date");
