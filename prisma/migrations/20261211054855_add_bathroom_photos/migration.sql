-- AlterTable
ALTER TABLE "Bathroom" ADD COLUMN     "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "BathroomPhoto" (
    "id" SERIAL NOT NULL,
    "url" TEXT NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bathroomId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "reviewId" INTEGER,

    CONSTRAINT "BathroomPhoto_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "BathroomPhoto" ADD CONSTRAINT "BathroomPhoto_bathroomId_fkey" FOREIGN KEY ("bathroomId") REFERENCES "Bathroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BathroomPhoto" ADD CONSTRAINT "BathroomPhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BathroomPhoto" ADD CONSTRAINT "BathroomPhoto_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE SET NULL ON UPDATE CASCADE;
