export default function Header() {
  return (
    <header className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 px-4 py-2.5 flex items-center justify-between shrink-0 z-50 shadow-md">
      <a href="/" className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
          </svg>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-bold text-white tracking-tight">US Water Watch</span>
          <span className="text-xs text-blue-200 hidden sm:inline">Real-Time Monitoring</span>
        </div>
      </a>

      <div className="flex items-center gap-3 text-sm">
        <span className="text-blue-200 text-xs hidden md:inline">
          13,000+ monitoring stations
        </span>
        <div className="h-4 w-px bg-blue-400/40 hidden md:block" />
        <a
          href="https://waterdata.usgs.gov"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-200 hover:text-white transition-colors text-xs"
        >
          USGS
        </a>
        <a
          href="https://tidesandcurrents.noaa.gov"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-200 hover:text-white transition-colors text-xs"
        >
          NOAA
        </a>
      </div>
    </header>
  );
}
