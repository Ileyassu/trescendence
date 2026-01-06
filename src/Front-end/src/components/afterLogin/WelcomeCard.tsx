export function WelcomeCard() {
  const card = (
    <div class="relative bg-linear-to-br from-primary-dark/80 via-primary-dark/50 to-primary-dark/30 rounded-3xl border border-primary/30 overflow-hidden shadow-2xl">
      <div class="absolute -top-24 -left-24 w-64 h-64 bg-linear-to-br from-cyan-500/30 via-blue-500/20 to-transparent rounded-full blur-3xl animate-pulse"></div>
      <div
        class="absolute -bottom-20 -right-20 w-56 h-56 bg-linear-to-tl from-pink-500/30 via-purple-500/20 to-transparent rounded-full blur-3xl animate-pulse"
        style="animation-delay: 1s;"
      ></div>
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-linear-to-r from-primary/10 to-transparent rounded-full blur-2xl"></div>

      <div class="relative overflow-hidden h-[520px]">
        <div class="h-full relative overflow-hidden bg-black">
            <div class="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
            <div class="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl"></div>

            <div class="flex flex-col items-center justify-center h-full relative z-10">
              <div class="relative group">
                <div class="absolute inset-0 bg-primary/30 rounded-full blur-2xl scale-150 group-hover:scale-[1.7] transition-transform duration-500"></div>

                <div class="relative bg-black/60 backdrop-blur-lg rounded-full border-2 border-primary/40 group-hover:border-primary/60 transition-all duration-500 shadow-2xl p-16 flex flex-col items-center justify-center">
                  <p class="text-primary text-xs font-medium uppercase tracking-[0.4em] mb-6">
                    Welcome To
                  </p>

                  <img
                    src="/media/logo/logo.png"
                    alt="VSPACE Logo"
                    class="w-40 h-40 object-contain drop-shadow-2xl group-hover:scale-110 transition-transform duration-500 mb-6"
                  />

                  <a href="/game">
                    <button class="group/btn relative overflow-hidden bg-linear-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-black font-bold text-sm uppercase tracking-widest px-10 py-3 rounded-full transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-xl hover:shadow-primary/40 border-2 border-primary/30 hover:border-white/20">
                      <span class="relative z-10 flex items-center gap-2">
                        <svg
                          class="w-3 h-3 group-hover/btn:translate-x-1 transition-transform duration-300"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" />
                        </svg>
                        Start Now
                      </span>
                      <div class="absolute inset-0 bg-white/10 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 skew-x-12"></div>
                    </button>
                  </a>
                </div>
              </div>
            </div>
        </div>
      </div>

    </div>
  ) as HTMLElement;

  return card;
}
