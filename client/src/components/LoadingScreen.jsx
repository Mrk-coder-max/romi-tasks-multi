export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center">
        {/* Roblox-style logo */}
        <div className="roblox-logo w-20 h-20 mx-auto mb-6 animate-pulse-slow">
          <div className="roblox-logo-inner w-6 h-6"></div>
        </div>
        <p className="text-roblox-gray-light text-lg">טוען...</p>
      </div>
    </div>
  );
}
