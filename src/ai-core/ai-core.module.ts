import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { VectorStoreService } from './services/vector-store.service';
import { EmbeddingService } from './services/embedding.service';
import { DocumentProcessorService } from './services/document-processor.service';
import { IngestionService } from './services/ingestion.service';
import { LlmService } from './services/llm.service';
import { RagService } from './services/rag.service';
import { VisionService } from './services/vision.service';
import { ChatContextService } from './services/chat-context.service';
import { IngestionController } from './controllers/ingestion.controller';
import { RagController } from './controllers/rag.controller';
import { VisionController } from './controllers/vision.controller';
import { ChatController } from './controllers/chat.controller';

@Module({
  imports: [
    ConfigModule,
    MulterModule.register({ storage: undefined }),
  ],
  controllers: [
    IngestionController,
    RagController,
    VisionController,
    ChatController,
  ],
  providers: [
    VectorStoreService,
    EmbeddingService,
    DocumentProcessorService,
    IngestionService,
    LlmService,
    RagService,
    VisionService,
    ChatContextService,
  ],
  exports: [
    VectorStoreService,
    EmbeddingService,
    IngestionService,
    RagService,
    VisionService,
    ChatContextService,
  ],
})
export class AiCoreModule {}