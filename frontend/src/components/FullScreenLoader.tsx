export default function FullScreenLoader() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-bg">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}
