-- CreateTable
CREATE TABLE "ExtensionActivityEvent" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExtensionActivityEvent_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ExtensionActivityEvent" ADD CONSTRAINT "ExtensionActivityEvent_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "UserCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
