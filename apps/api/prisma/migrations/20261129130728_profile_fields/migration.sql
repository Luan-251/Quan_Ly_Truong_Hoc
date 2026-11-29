-- AlterTable
ALTER TABLE "Class" ADD COLUMN     "combination" TEXT;

-- AlterTable
ALTER TABLE "Student" ADD COLUMN     "ethnicity" TEXT,
ADD COLUMN     "placeOfBirth" TEXT,
ADD COLUMN     "previousSchool" TEXT;

-- AlterTable
ALTER TABLE "Teacher" ADD COLUMN     "address" TEXT,
ADD COLUMN     "dateOfBirth" DATE,
ADD COLUMN     "joinedAt" DATE,
ADD COLUMN     "position" TEXT,
ADD COLUMN     "qualification" TEXT,
ADD COLUMN     "rank" TEXT;
