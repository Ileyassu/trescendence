interface fotitoIcons {
  path: string;
  link: string;
}

export function FotitoLogin({ path, link }: fotitoIcons) {
  const handleClick = () => {
    if (link) {
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      localStorage.removeItem("tempUserId");
      localStorage.removeItem("justLoggedIn");

      location.href = link;
    }
  };

  return (
    <div
      class="cursor-pointer border-solid border-[1.8px] border-primary py-1.5 px-5 rounded-lg inline-flex items-center justify-center"
      onClick={handleClick}
    >
      <img class="w-5 h-5" src={path} alt="loginIcon" />
    </div>
  ) as HTMLElement;
}
