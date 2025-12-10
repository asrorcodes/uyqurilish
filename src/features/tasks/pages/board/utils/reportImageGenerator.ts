import html2canvas from 'html2canvas';

export const generateImageFromHTML = async (html: string) => {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.width = '800px';
  container.style.overflow = 'hidden';
  container.innerHTML = html;
  document.body.appendChild(container);

  // Heavy CSSlarni o‘chirish (katta tezlik qo‘shadi)
  container.querySelectorAll('*').forEach((el) => {
    const element = el as HTMLElement;
    element.style.boxShadow = 'none';
    element.style.filter = 'none';
    element.style.borderRadius = '0';
  });

  const canvas = await html2canvas(container, {
    scale: 1, // Eng katta tezlik
    useCORS: true,
    removeContainer: true,
  });

  document.body.removeChild(container);

  const imageUrl = canvas.toDataURL('image/png');
  const imageName =
  ((d = new Date()) =>
    `${d.getDate().toString().padStart(2,"0")}${(d.getMonth()+1)
      .toString().padStart(2,"0")}${d.getFullYear()}-${d.getSeconds()
      .toString().padStart(2,"0")}${d.getMinutes()
      .toString().padStart(2,"0")}${d.getHours()
      .toString().padStart(2,"0")}`)();


  return {
    filePath: '',
    name: `${imageName}`,
    size: Math.round((imageUrl.length * 3) / 4),
    mimeType: 'image/png',
    url: imageUrl,
  };
};
