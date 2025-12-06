'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Upload, Image as ImageIcon, Send, Loader2, CheckCircle, Link, FileImage } from 'lucide-react';
import { toast } from 'sonner';

export default function TelegramPostCreator() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [postLink, setPostLink] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [uploadMethod, setUploadMethod] = useState<'file' | 'url'>('file');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isProcessingUrl, setIsProcessingUrl] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        setSelectedImage(file);
        setImageUrl('');
        const reader = new FileReader();
        reader.onload = (e) => {
          setImagePreview(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        toast.error('لطفاً یک فایل تصویر انتخاب کنید');
      }
    }
  };

  const handleImageUrlProcess = async () => {
    if (!imageUrl.trim()) {
      toast.error('لطفاً لینک تصویر را وارد کنید');
      return;
    }

    setIsProcessingUrl(true);
    try {
      const response = await fetch('/api/telegram/process-image-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageUrl }),
      });

      const result = await response.json();

      if (result.success) {
        setImagePreview(result.processedImageUrl);
        setSelectedImage(null);
        toast.success('تصویر با موفقیت پردازش شد');
      } else {
        toast.error(result.error || 'خطا در پردازش تصویر');
      }
    } catch (error) {
      console.error('Error processing image URL:', error);
      toast.error('خطا در پردازش لینک تصویر');
    } finally {
      setIsProcessingUrl(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      const response = await fetch('/api/telegram/test');
      const result = await response.json();

      if (result.success) {
        toast.success('اتصال به تلگرام با موفقیت برقرار شد!', {
          description: `ربات: ${result.bot.first_name} | کانال: ${result.channel?.title || 'نامشخص'}`
        });
      } else {
        toast.error('خطا در اتصال به تلگرام', {
          description: result.error
        });
      }
    } catch (error) {
      console.error('Test error:', error);
      toast.error('خطا در تست اتصال');
    } finally {
      setIsTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!imagePreview || !title.trim() || !description.trim()) {
      toast.error('لطفاً تمام فیلدها را تکمیل کنید');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      
      if (selectedImage) {
        // File upload method
        formData.append('image', selectedImage);
      } else if (imageUrl) {
        // URL method - send the processed image URL
        formData.append('imageUrl', imageUrl);
      }
      
      formData.append('title', title);
      formData.append('description', description);
      formData.append('postLink', postLink);

      const response = await fetch('/api/telegram/post', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (response.ok) {
        toast.success('پست با موفقیت در کانال تلگرام منتشر شد!');
        // Reset form
        setTitle('');
        setDescription('');
        setPostLink('');
        setSelectedImage(null);
        setImageUrl('');
        setImagePreview(null);
        setUploadMethod('file');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        toast.error(result.error || 'خطا در ارسال پست');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('خطا در ارتباط با سرور');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4" dir="rtl">
      <div className="max-w-2xl mx-auto">
        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-gray-800 flex items-center justify-center gap-2">
              <Send className="w-6 h-6" />
              ارسال پست به کانال تلگرام
            </CardTitle>
            <CardDescription className="text-gray-600">
              تصویر، تیتر و توضیحات خود را وارد کنید تا در کانال تلگرام منتشر شود
            </CardDescription>
            <div className="mt-4">
              <Button 
                onClick={handleTestConnection}
                variant="outline"
                size="sm"
                className="text-green-600 border-green-600 hover:bg-green-50"
                disabled={isTesting}
              >
                {isTesting ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    در حال تست اتصال...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 ml-2" />
                    تست اتصال به تلگرام
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Image Upload */}
              <div className="space-y-2">
                <Label htmlFor="image" className="text-sm font-medium text-gray-700">
                  تصویر پست
                </Label>
                
                {/* Upload Method Selection */}
                <div className="flex gap-2 mb-4">
                  <Button
                    type="button"
                    variant={uploadMethod === 'file' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setUploadMethod('file')}
                    className="flex items-center gap-2"
                  >
                    <FileImage className="w-4 h-4" />
                    آپلود فایل
                  </Button>
                  <Button
                    type="button"
                    variant={uploadMethod === 'url' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setUploadMethod('url')}
                    className="flex items-center gap-2"
                  >
                    <Link className="w-4 h-4" />
                    لینک تصویر
                  </Button>
                </div>

                {/* File Upload Method */}
                {uploadMethod === 'file' ? (
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {imagePreview && !imageUrl ? (
                      <div className="space-y-4">
                        <img 
                          src={imagePreview} 
                          alt="پیش‌نمایش تصویر" 
                          className="max-h-64 mx-auto rounded-lg shadow-md"
                        />
                        <p className="text-sm text-gray-600">برای تغییر تصویر کلیک کنید</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <ImageIcon className="w-12 h-12 mx-auto text-gray-400" />
                        <div>
                          <p className="text-lg font-medium text-gray-700">انتخاب تصویر</p>
                          <p className="text-sm text-gray-500">برای انتخاب تصویر کلیک کنید یا بکشید</p>
                        </div>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      id="image"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </div>
                ) : (
                  /* URL Method */
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        type="url"
                        placeholder="لینک تصویر را وارد کنید..."
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        onClick={handleImageUrlProcess}
                        disabled={isProcessingUrl || !imageUrl.trim()}
                        className="flex items-center gap-2"
                      >
                        {isProcessingUrl ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle className="w-4 h-4" />
                        )}
                        پردازش
                      </Button>
                    </div>
                    {imagePreview && imageUrl && (
                      <div className="space-y-2">
                        <img 
                          src={imagePreview} 
                          alt="پیش‌نمایش تصویر" 
                          className="max-h-64 mx-auto rounded-lg shadow-md"
                        />
                        <p className="text-sm text-green-600 text-center">تصویر با موفقیت پردازش شد</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Title Input */}
              <div className="space-y-2">
                <Label htmlFor="title" className="text-sm font-medium text-gray-700">
                  تیتر پست
                </Label>
                <Input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="تیتر پست خود را وارد کنید..."
                  className="text-right"
                  dir="rtl"
                />
              </div>

              {/* Description Textarea */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-medium text-gray-700">
                  توضیحات پست
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="توضیحات کامل پست خود را وارد کنید..."
                  rows={4}
                  className="text-right resize-none"
                  dir="rtl"
                />
              </div>

              {/* Post Link Input */}
              <div className="space-y-2">
                <Label htmlFor="postLink" className="text-sm font-medium text-gray-700">
                  لینک پست (اختیاری)
                </Label>
                <Input
                  id="postLink"
                  type="url"
                  value={postLink}
                  onChange={(e) => setPostLink(e.target.value)}
                  placeholder="لینک وب‌سایت یا صفحه مورد نظر را وارد کنید..."
                  className="text-right"
                  dir="ltr"
                />
                <p className="text-xs text-gray-500">
                  این لینک در انتهای پست نمایش داده خواهد شد
                </p>
              </div>

              {/* Submit Button */}
              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    در حال ارسال...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    ارسال به کانال تلگرام
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}