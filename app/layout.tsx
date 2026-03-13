export const metadata = {
  title: '回忆录助手',
  description: 'AI语音采访回忆录',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
