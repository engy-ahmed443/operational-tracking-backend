 import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { VisionService } from '../services/vision.service';

@Controller('ai/vision')
export class VisionController {
  constructor(private visionService: VisionService) {}

  @Post('analyze')
  @UseInterceptors(FileInterceptor('image'))
  async analyzeImage(
    @UploadedFile() file: any,
    @Body() body: { context?: string },
  ) {
    if (!file) {
      return { error: 'Image file is required' };
    }

    // Convert image buffer to base64
    const imageBase64 = file.buffer.toString('base64');
    const mimeType = file.mimetype || 'image/jpeg';

    console.log('Analyzing image:', file.originalname);
    console.log('Size:', Math.round(file.size / 1024), 'KB');

    const result = await this.visionService.analyzeImage(
      imageBase64,
      mimeType,
      body.context || '',
    );

    return {
      success: true,
      filename: file.originalname,
      analysis: result,
    };
  }
}
