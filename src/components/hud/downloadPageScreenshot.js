export default async function downloadPageScreenshot({ allowTaint = false } = {}) {
  const html2canvas = (await import('html2canvas')).default;
  const canvas = await html2canvas(document.body, {
    backgroundColor: '#ffffff', scale: 2, useCORS: true, allowTaint, logging: false,
  });
  const link = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  link.download = `SaintAgent_Screenshot_${timestamp}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}