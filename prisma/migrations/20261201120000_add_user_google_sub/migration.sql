-- Liga explícita de contas Google: guarda o `sub` OpenID da Google depois de o
-- utilizador confirmar a senha da conta local existente. Nunca preenchido por
-- correspondência de email.

-- AlterTable
ALTER TABLE "User" ADD COLUMN "googleSub" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_googleSub_key" ON "User"("googleSub");
