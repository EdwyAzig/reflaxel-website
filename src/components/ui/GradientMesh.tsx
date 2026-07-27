export function GradientMesh({ className = '' }: { className?: string }) {
  return (
    <div className={`mesh-bg absolute inset-0 -z-10 ${className}`} aria-hidden="true">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-mesh-drift" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl animate-mesh-drift" style={{ animationDelay: '-5s' }} />
      <div className="absolute top-1/2 right-1/3 w-64 h-64 bg-teal-500/8 rounded-full blur-3xl animate-mesh-drift" style={{ animationDelay: '-10s' }} />
    </div>
  );
}
