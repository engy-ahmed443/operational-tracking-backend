import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiCoreModule } from './ai-core/ai-core.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AiCoreModule,
  ],
})
export class AppModule {}