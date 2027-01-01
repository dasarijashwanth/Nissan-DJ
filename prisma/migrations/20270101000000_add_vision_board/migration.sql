-- CreateTable
CREATE TABLE IF NOT EXISTS "VisionGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Lifestyle',
    "quarter" TEXT NOT NULL DEFAULT 'All Year',
    "why" TEXT,
    "imageUrl" TEXT,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "dueDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VisionGoal_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "VisionGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "RoutineHabit" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "block" TEXT NOT NULL DEFAULT 'morning',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RoutineHabit_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RoutineHabit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "DailyRoutineLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "completedHabitIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "mood" INTEGER,
    "win" TEXT,
    "lesson" TEXT,
    "focus" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DailyRoutineLog_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "DailyRoutineLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "Achievement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Lifestyle',
    "notes" TEXT,
    "achievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Achievement_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Achievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "VisionGoal_userId_idx" ON "VisionGoal"("userId");
CREATE INDEX IF NOT EXISTS "RoutineHabit_userId_idx" ON "RoutineHabit"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "DailyRoutineLog_userId_date_key" ON "DailyRoutineLog"("userId", "date");
CREATE INDEX IF NOT EXISTS "DailyRoutineLog_userId_idx" ON "DailyRoutineLog"("userId");
CREATE INDEX IF NOT EXISTS "Achievement_userId_idx" ON "Achievement"("userId");
CREATE INDEX IF NOT EXISTS "Achievement_achievedAt_idx" ON "Achievement"("achievedAt");
