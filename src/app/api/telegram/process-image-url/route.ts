import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

export async function POST(request: NextRequest) {
  try {
    const { imageUrl } = await request.json();

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'لینک تصویر الزامی است' },
        { status: 400 }
      );
    }

    // Fetch image from URL
    const imageResponse = await fetch(imageUrl);
    
    if (!imageResponse.ok) {
      return NextResponse.json(
        { error: 'خطا در دانلود تصویر از لینک' },
        { status: 400 }
      );
    }

    // Convert response to buffer
    const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
    
    // Process image to 1:1 ratio
    const processedImageBuffer = await processImageToSquare(imageBuffer);
    
    // Convert to base64 for preview
    const base64Image = processedImageBuffer.toString('base64');
    const dataUrl = `data:image/jpeg;base64,${base64Image}`;

    return NextResponse.json({
      success: true,
      processedImageUrl: dataUrl,
      message: 'تصویر با موفقیت به فرمت مربع تبدیل شد'
    });

  } catch (error) {
    console.error('Error processing image URL:', error);
    return NextResponse.json(
      { error: 'خطا در پردازش تصویر' },
      { status: 500 }
    );
  }
}

async function processImageToSquare(imageBuffer: Buffer): Promise<Buffer> {
  try {
    // Get image metadata
    const metadata = await sharp(imageBuffer).metadata();
    
    if (!metadata.width || !metadata.height) {
      throw new Error('Unable to get image dimensions');
    }

    // Calculate square dimensions (use the smaller dimension)
    const size = Math.min(metadata.width, metadata.height);
    
    // Calculate crop coordinates (center crop)
    const left = Math.floor((metadata.width - size) / 2);
    const top = Math.floor((metadata.height - size) / 2);
    
    // Process image: crop to square and resize to optimal size (1024x1024)
    const processedBuffer = await sharp(imageBuffer)
      .extract({
        left: left,
        top: top,
        width: size,
        height: size
      })
      .resize(1024, 1024, {
        fit: 'cover',
        position: 'center'
      })
      .jpeg({
        quality: 85,
        progressive: true
      })
      .toBuffer();
    
    return processedBuffer;
    
  } catch (error) {
    console.error('Error processing image:', error);
    throw new Error('Failed to process image to square format');
  }
}