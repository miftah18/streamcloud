import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import os from 'os';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const loadAvg = os.loadavg();

  // CPU usage approximation
  const cpuUsage = Math.min(Math.round((loadAvg[0] / cpus.length) * 100), 100);

  return NextResponse.json({
    cpu: { usage: cpuUsage, cores: cpus.length, model: cpus[0]?.model || 'Unknown' },
    memory: { total: totalMem, used: usedMem, free: freeMem, usagePercent: Math.round((usedMem / totalMem) * 100) },
    uptime: os.uptime(),
    platform: os.platform(),
    arch: os.arch(),
  });
}
