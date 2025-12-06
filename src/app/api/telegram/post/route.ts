import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const image = formData.get('image') as File;
    const imageUrl = formData.get('imageUrl') as string;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const postLink = formData.get('postLink') as string;

    if (!title || !description) {
      return NextResponse.json(
        { error: 'تمام فیلدها الزامی هستند' },
        { status: 400 }
      );
    }

    if (!image && !imageUrl) {
      return NextResponse.json(
        { error: 'تصویر الزامی است' },
        { status: 400 }
      );
    }

    let base64Image: string;

    if (image) {
      // Process uploaded file to 1:1 ratio
      const processedImageBuffer = await processImageToSquare(image);
      base64Image = processedImageBuffer.toString('base64');
    } else if (imageUrl) {
      // Process image from URL to 1:1 ratio
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        return NextResponse.json(
          { error: 'خطا در دانلود تصویر از لینک' },
          { status: 400 }
        );
      }
      const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
      const processedImageBuffer = await processImageToSquare(imageBuffer);
      base64Image = processedImageBuffer.toString('base64');
    } else {
      return NextResponse.json(
        { error: 'تصویر الزامی است' },
        { status: 400 }
      );
    }

    // Call Telegram Bot API
    const telegramResponse = await sendToTelegramChannel({
      image: base64Image,
      title,
      description,
      imageName: 'processed-square.jpg',
      postLink
    });

    if (telegramResponse.success) {
      return NextResponse.json({ 
        success: true, 
        message: 'پست با موفقیت در کانال تلگرام منتشر شد',
        postId: telegramResponse.postId
      });
    } else {
      return NextResponse.json(
        { error: telegramResponse.error || 'خطا در ارسال به تلگرام' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'خطای داخلی سرور' },
      { status: 500 }
    );
  }
}

async function processImageToSquare(image: File | Buffer): Promise<Buffer> {
  try {
    // Convert File to Buffer if needed
    let imageBuffer: Buffer;
    if (image instanceof File) {
      imageBuffer = Buffer.from(await image.arrayBuffer());
    } else {
      imageBuffer = image;
    }
    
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

async function sendToTelegramChannel(data: {
  image: string;
  title: string;
  description: string;
  imageName: string;
  postLink?: string;
}) {
  try {
    // Import ZAI SDK
    const ZAI = await import('z-ai-web-dev-sdk');
    const zai = await ZAI.create();

    // Create the formatted message for Telegram
    const signature = `\n\n#ماناملات\nتولید و اجرای تخصصی کفپوش بتنی و رزینی\nافزودنی های بتن و محصولات پایه سیمانی\nوبسایت: https://manamalat.com/`;
    const linkText = data.postLink ? `\n\nلینک: ${data.postLink}` : '';
    const message = `*${data.title}*\n\n${data.description}${signature}${linkText}`;

    // Use ZAI to interact with Telegram Bot API
    const response = await zai.functions.invoke('telegram_send_photo', {
      chat_id: process.env.TELEGRAM_CHANNEL_ID || '@your_channel', // Replace with your channel ID
      photo: `data:image/jpeg;base64,${data.image}`,
      caption: message,
      parse_mode: 'Markdown'
    });

    return {
      success: true,
      postId: response.result?.message_id || Date.now()
    };

  } catch (error) {
    console.error('Telegram API Error:', error);
    
    // Fallback implementation using direct HTTP request to Telegram Bot API
    try {
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      const channelId = process.env.TELEGRAM_CHANNEL_ID || '@your_channel';
      
      if (!botToken) {
        throw new Error('Telegram bot token not configured');
      }

      // Use multipart/form-data boundary approach for Node.js
      const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substr(2, 16);
      
      let body = `--${boundary}\r\n`;
      body += `Content-Disposition: form-data; name="chat_id"\r\n\r\n${channelId}\r\n`;
      body += `--${boundary}\r\n`;
      body += `Content-Disposition: form-data; name="photo"; filename="${data.imageName}"\r\n`;
      body += `Content-Type: image/jpeg\r\n\r\n`;
      
      const imageBuffer = Buffer.from(data.image, 'base64');
      const headerBuffer = Buffer.from(body, 'utf8');
      const footerBuffer = Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="caption"\r\n\r\n*${data.title}*\n\n${data.description}\n\n#ماناملات\nتولید و اجرای تخصصی کفپوش بتنی و رزینی\nافزودنی های بتن و محصولات پایه سیمانی\nوبسایت: https://manamalat.com/${data.postLink ? `\n\nلینک: ${data.postLink}` : ''}\r\n--${boundary}\r\nContent-Disposition: form-data; name="parse_mode"\r\n\r\nMarkdown\r\n--${boundary}--\r\n`, 'utf8');
      
      const finalBody = Buffer.concat([headerBuffer, imageBuffer, footerBuffer]);

      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${botToken}/sendPhoto`,
        {
          method: 'POST',
          headers: {
            'Content-Type': `multipart/form-data; boundary=${boundary}`,
          },
          body: finalBody,
        }
      );

      const telegramResult = await telegramResponse.json();

      if (telegramResult.ok) {
        return {
          success: true,
          postId: telegramResult.result.message_id
        };
      } else {
        throw new Error(telegramResult.description || 'Failed to send to Telegram');
      }

    } catch (fallbackError) {
      console.error('Fallback Telegram API Error:', fallbackError);
      return {
        success: false,
        error: 'خطا در ارسال به تلگرام: ' + (fallbackError as Error).message
      };
    }
  }
}