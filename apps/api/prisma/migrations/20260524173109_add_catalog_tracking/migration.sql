-- CreateTable
CREATE TABLE "KnownProduct" (
    "productId" INTEGER NOT NULL,

    CONSTRAINT "KnownProduct_pkey" PRIMARY KEY ("productId")
);

-- CreateTable
CREATE TABLE "NewProduct" (
    "productId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "group" TEXT,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewProduct_pkey" PRIMARY KEY ("productId")
);
