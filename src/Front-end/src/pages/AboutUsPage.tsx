import { Header } from "../components/Header";
import { HeroBackground } from "../components/BgContainer";
import { Footer } from "@/components/footer";
import { LoginButton } from "@/components/LoginButton";
import { SignupButton } from "@/components/SignupButton";

export function AboutUsPage() {
  const header = Header({
    title: "Ft_Trescendence",
    links: [
      { name: "Home", url: "/" },
      { name: "Login", url: "login" }
    ]
  });

  const main = (
    <div class="min-h-screen flex items-center justify-center px-8 lg:px-16">
      <div class="max-w-4xl w-full space-y-12 py-20">
        {}
        <div class="text-center space-y-4">
          <h1 class="text-6xl lg:text-7xl font-bold text-white">About Us</h1>
          <div class="h-1 w-32 bg-primary mx-auto"></div>
        </div>

        {}
        <div class="space-y-8 text-white">
          {}
          <div class="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
            <h2 class="text-3xl font-semibold mb-4 text-primary">Welcome to VOID SPACE</h2>
            <p class="text-lg text-gray-300 leading-relaxed">
              VOID SPACE is more than just a gaming platform – it's a community where players come together
              to compete, connect, and experience the thrill of classic ping pong reimagined for the digital age.
            </p>
          </div>

          {/* Mission */}
          <div class="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
            <h2 class="text-3xl font-semibold mb-4 text-primary">Our Mission</h2>
            <p class="text-lg text-gray-300 leading-relaxed">
              Our mission is to create an engaging and competitive environment where players of all skill levels
              can enjoy intense ping pong matches, participate in tournaments, and climb the leaderboards.
              We believe in fair play, community engagement, and providing a seamless gaming experience.
            </p>
          </div>

          {/* Features */}
          <div class="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
            <h2 class="text-3xl font-semibold mb-4 text-primary">What We Offer</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-2">
                <h3 class="text-xl font-semibold text-white">🏓 Real-Time Multiplayer</h3>
                <p class="text-gray-300">
                  Experience smooth, lag-free gameplay with our optimized real-time multiplayer system.
                </p>
              </div>
              <div class="space-y-2">
                <h3 class="text-xl font-semibold text-white">🏆 Tournaments</h3>
                <p class="text-gray-300">
                  Compete in organized tournaments and prove you're the best player in the community.
                </p>
              </div>
              <div class="space-y-2">
                <h3 class="text-xl font-semibold text-white">📊 Leaderboards</h3>
                <p class="text-gray-300">
                  Track your progress and see where you stand among other competitive players.
                </p>
              </div>
              <div class="space-y-2">
                <h3 class="text-xl font-semibold text-white">💬 Chat System</h3>
                <p class="text-gray-300">
                  Connect with other players, make friends, and build your gaming community.
                </p>
              </div>
            </div>
          </div>

          {}
          <div class="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
            <h2 class="text-3xl font-semibold mb-4 text-primary">The Team</h2>
            <p class="text-lg text-gray-300 leading-relaxed mb-8">
              Created and maintained by a passionate team of developers dedicated to delivering the best gaming experience possible.
              We continuously work on improving the platform, adding new features, and ensuring a fair and enjoyable
              environment for all players.
            </p>
            <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              <a href="https://github.com/26TOXIC26" target="_blank" rel="noopener noreferrer" class="cursor-pointer group relative bg-gradient-to-br from-red-600/20 to-transparent hover:from-red-600/40 hover:to-red-600/10 transition-all duration-300 rounded-xl p-6 text-center border-2 border-red-600/30 hover:border-red-600 hover:shadow-lg hover:shadow-red-600/50 hover:scale-105 transform overflow-hidden">
                <img src="/media/avatar/team/26toxic26.png" alt="26TOXIC26" class="w-20 h-20 mx-auto mb-3 rounded-full border-2 border-red-600/50 group-hover:border-red-600 object-cover transition-all duration-300" />
                <p class="text-white font-bold text-base group-hover:text-red-400 transition-colors">26TOXIC26</p>
                <div class="cursor-pointer absolute inset-0 bg-red-600/95 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-full group-hover:translate-y-0">
                  <p class="cursor-pointer text-white text-sm font-medium text-center">Backend Engineer & Database Specialist</p>
                </div>
              </a>
              <a href="https://github.com/Ileyassu" target="_blank" rel="noopener noreferrer" class="cursor-pointer group relative bg-gradient-to-br from-white/20 to-transparent hover:from-white/40 hover:to-white/10 transition-all duration-300 rounded-xl p-6 text-center border-2 border-white/30 hover:border-white hover:shadow-lg hover:shadow-white/50 hover:scale-105 transform overflow-hidden">
                <img src="/media/avatar/team/nero.png" alt="Nero" class="w-20 h-20 mx-auto mb-3 rounded-full border-2 border-white/50 group-hover:border-white object-cover transition-all duration-300" />
                <p class="text-white font-bold text-base group-hover:text-gray-200 transition-colors">Nero</p>
                <div class="cursor-pointer absolute inset-0 bg-white/95 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-full group-hover:translate-y-0">
                  <p class="cursor-pointer text-gray-900 text-sm font-medium text-center">Frontend Developer & UI/UX Designer</p>
                </div>
              </a>
              <a href="https://github.com/sbython" target="_blank" rel="noopener noreferrer" class="cursor-pointer group relative bg-gradient-to-br from-cyan-500/20 to-transparent hover:from-cyan-500/40 hover:to-cyan-500/10 transition-all duration-300 rounded-xl p-6 text-center border-2 border-cyan-500/30 hover:border-cyan-500 hover:shadow-lg hover:shadow-cyan-500/50 hover:scale-105 transform overflow-hidden">
                <img src="/media/avatar/team/spython.png" alt="SPYTHON" class="w-20 h-20 mx-auto mb-3 rounded-full border-2 border-cyan-500/50 group-hover:border-cyan-500 object-cover transition-all duration-300" />
                <p class="text-white font-bold text-base group-hover:text-cyan-400 transition-colors">SPYTHON</p>
                <div class="cursor-pointer absolute inset-0 bg-cyan-500/95 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-full group-hover:translate-y-0">
                  <p class="cursor-pointer text-white text-sm font-medium text-center">Game Logic Developer & Real-time Systems</p>
                </div>
              </a>
              <a href="https://github.com/alaaouar" target="_blank" rel="noopener noreferrer" class="cursor-pointer group relative bg-gradient-to-br from-orange-500/20 to-transparent hover:from-orange-500/40 hover:to-orange-500/10 transition-all duration-300 rounded-xl p-6 text-center border-2 border-orange-500/30 hover:border-orange-500 hover:shadow-lg hover:shadow-orange-500/50 hover:scale-105 transform overflow-hidden">
                <img src="/media/avatar/team/alaaouar.jpeg" alt="Fariss" class="w-20 h-20 mx-auto mb-3 rounded-full border-2 border-orange-500/50 group-hover:border-orange-500 object-cover transition-all duration-300" />
                <p class="text-white font-bold text-base group-hover:text-orange-400 transition-colors">Fariss</p>
                <div class="cursor-pointer absolute inset-0 bg-orange-500/95 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-full group-hover:translate-y-0">
                  <p class="cursor-pointer text-white text-sm font-medium text-center">Chat Developer & WebSocket Specialist</p>
                </div>
              </a>
              <a href="https://github.com/IEL-oustora" target="_blank" rel="noopener noreferrer" class="cursor-pointer group relative bg-gradient-to-br from-blue-500/20 to-transparent hover:from-blue-500/40 hover:to-blue-500/10 transition-all duration-300 rounded-xl p-6 text-center border-2 border-blue-500/30 hover:border-blue-500 hover:shadow-lg hover:shadow-blue-500/50 hover:scale-105 transform overflow-hidden">
                <img src="/media/avatar/team/iel-koub.jpeg" alt="Imad" class="w-20 h-20 mx-auto mb-3 rounded-full border-2 border-blue-500/50 group-hover:border-blue-500 object-cover transition-all duration-300" />
                <p class="text-white font-bold text-base group-hover:text-blue-400 transition-colors">Imad</p>
                <div class="cursor-pointer absolute inset-0 bg-blue-500/95 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-full group-hover:translate-y-0">
                  <p class="cursor-pointer text-white text-sm font-medium text-center">CyberSecurity Specialist & Tester</p>
                </div>
              </a>
            </div>
          </div>

          {}
        </div>
      </div>
    </div>
  ) as HTMLElement;


  const joinUsSection = (
    <div class="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10 text-center">
      <h2 class="text-3xl font-semibold mb-4 text-primary">Join Us Today</h2>
      <p class="text-lg text-gray-300 mb-6">
        Ready to start your journey? Sign up now and become part of the VOID SPACE community!
      </p>
    </div>
  ) as HTMLElement;

  const buttonsContainer = (
    <div class="flex gap-4 justify-center">
    </div>
  ) as HTMLElement;

  buttonsContainer.appendChild(SignupButton());
  buttonsContainer.appendChild(LoginButton());

  joinUsSection.appendChild(buttonsContainer);
  main.querySelector('.space-y-8')?.appendChild(joinUsSection);

  const container = (
    <div class="relative overflow-hidden min-h-screen">
      <HeroBackground />
    </div>
  ) as HTMLElement;

  container.append(header);
  container.append(main);
  container.append(Footer(true));
  return container;
}
