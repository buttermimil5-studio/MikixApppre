import { NextResponse } from 'next/server';
import path from 'path';
import { promises as fs } from 'fs';
import prisma from '@/lib/prisma';

function getExtensionFromMime(contentType: string, fallbackUrl: string): string {
  const lower = contentType.toLowerCase();
  if (lower.includes('jpeg') || lower.includes('jpg')) return 'jpg';
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('gif')) return 'gif';
  if (lower.includes('svg')) return 'svg';
  const match = fallbackUrl.split('?')[0].match(/\.(png|jpg|jpeg|webp|gif)$/i);
  if (match) return match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  return 'png';
}

/**
 * Downloads the store's configured referral QR image with Content-Disposition: attachment
 * so agents can reliably save the image on desktop, iOS, and Android.
 * Only ever serves the exact URL stored in StoreSetting.referralQrUrl (no SSRF risk).
 */
export async function GET() {
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: 'default' },
      select: { referralQrUrl: true },
    });

    const qrUrl = setting?.referralQrUrl?.trim();
    if (!qrUrl) {
      return NextResponse.json({ error: 'ยังไม่ได้ตั้งค่ารูปภาพคิวอาร์' }, { status: 404 });
    }

    // Case 1: Local asset inside /public
    if (qrUrl.startsWith('/') && !qrUrl.startsWith('//')) {
      const publicRoot = path.resolve(process.cwd(), 'public');
      const resolvedPath = path.resolve(publicRoot, qrUrl.slice(1).split('?')[0]);
      if (!resolvedPath.startsWith(publicRoot + path.sep)) {
        return NextResponse.json({ error: 'เส้นทางไฟล์ไม่ถูกต้อง' }, { status: 400 });
      }
      const fileBytes = await fs.readFile(resolvedPath);
      const ext = path.extname(resolvedPath).replace('.', '').toLowerCase() || 'png';
      const contentType =
        ext === 'jpg' || ext === 'jpeg'
          ? 'image/jpeg'
          : ext === 'webp'
            ? 'image/webp'
            : ext === 'gif'
              ? 'image/gif'
              : ext === 'svg'
                ? 'image/svg+xml'
                : 'image/png';

      return new NextResponse(fileBytes, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="miki-invite-qr.${ext}"`,
          'Cache-Control': 'private, max-age=60',
        },
      });
    }

    // Case 2: Remote HTTPS/HTTP image URL configured by admin
    let parsed: URL;
    try {
      parsed = new URL(qrUrl);
    } catch {
      return NextResponse.json({ error: 'ลิงก์รูปภาพไม่ถูกต้อง' }, { status: 400 });
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return NextResponse.json({ error: 'โปรโตคอลของลิงก์ไม่ถูกต้อง' }, { status: 400 });
    }

    const upstream = await fetch(parsed.toString(), { cache: 'no-store' });
    if (!upstream.ok) {
      return NextResponse.json({ error: 'ไม่สามารถดึงรูปภาพคิวอาร์ได้' }, { status: 502 });
    }

    const contentType = upstream.headers.get('content-type') || 'image/png';
    if (!contentType.toLowerCase().startsWith('image/')) {
      return NextResponse.json({ error: 'ไฟล์ปลายทางไม่ใช่รูปภาพ' }, { status: 400 });
    }

    const arrayBuf = await upstream.arrayBuffer();
    const ext = getExtensionFromMime(contentType, qrUrl);

    return new NextResponse(Buffer.from(arrayBuf), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="miki-invite-qr.${ext}"`,
        'Cache-Control': 'private, max-age=60',
      },
    });
  } catch (err) {
    console.error('GET /api/referral-qr error:', err);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการดาวน์โหลดรูปภาพ' }, { status: 500 });
  }
}
