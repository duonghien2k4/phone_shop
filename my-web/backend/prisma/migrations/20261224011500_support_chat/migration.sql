CREATE TYPE "SupportConversationStatus" AS ENUM ('OPEN', 'CLOSED');

CREATE TYPE "SupportMessageSenderType" AS ENUM ('CUSTOMER', 'ADMIN');

CREATE TABLE "support_conversations" (
    "id" SERIAL NOT NULL,
    "customerId" INTEGER NOT NULL,
    "assignedAdminId" INTEGER,
    "status" "SupportConversationStatus" NOT NULL DEFAULT 'OPEN',
    "lastMessageAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_conversations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "support_messages" (
    "id" SERIAL NOT NULL,
    "conversationId" INTEGER NOT NULL,
    "senderId" INTEGER NOT NULL,
    "senderType" "SupportMessageSenderType" NOT NULL,
    "clientMessageId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_messages_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "support_read_cursors" (
    "conversationId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "lastReadMessageId" INTEGER,
    "lastReadAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_read_cursors_pkey" PRIMARY KEY ("conversationId", "userId")
);

CREATE UNIQUE INDEX "support_conversations_customerId_key" ON "support_conversations"("customerId");
CREATE INDEX "support_conversations_status_lastMessageAt_idx" ON "support_conversations"("status", "lastMessageAt");
CREATE INDEX "support_conversations_assignedAdminId_status_idx" ON "support_conversations"("assignedAdminId", "status");
CREATE UNIQUE INDEX "support_messages_conversationId_senderId_clientMessageId_key" ON "support_messages"("conversationId", "senderId", "clientMessageId");
CREATE INDEX "support_messages_conversationId_createdAt_id_idx" ON "support_messages"("conversationId", "createdAt", "id");
CREATE INDEX "support_messages_senderId_createdAt_idx" ON "support_messages"("senderId", "createdAt");
CREATE INDEX "support_read_cursors_userId_lastReadAt_idx" ON "support_read_cursors"("userId", "lastReadAt");

ALTER TABLE "support_conversations"
    ADD CONSTRAINT "support_conversations_customerId_fkey"
    FOREIGN KEY ("customerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "support_conversations"
    ADD CONSTRAINT "support_conversations_assignedAdminId_fkey"
    FOREIGN KEY ("assignedAdminId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "support_messages"
    ADD CONSTRAINT "support_messages_conversationId_fkey"
    FOREIGN KEY ("conversationId") REFERENCES "support_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "support_messages"
    ADD CONSTRAINT "support_messages_senderId_fkey"
    FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "support_read_cursors"
    ADD CONSTRAINT "support_read_cursors_conversationId_fkey"
    FOREIGN KEY ("conversationId") REFERENCES "support_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "support_read_cursors"
    ADD CONSTRAINT "support_read_cursors_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "support_read_cursors"
    ADD CONSTRAINT "support_read_cursors_lastReadMessageId_fkey"
    FOREIGN KEY ("lastReadMessageId") REFERENCES "support_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
