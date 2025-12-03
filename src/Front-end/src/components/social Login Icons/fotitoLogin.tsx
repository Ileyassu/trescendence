export interface fotitoIcons {
  text?: string;
  path?: string;
  link?: string;
}

export function FotitoLogin({ path, link, text }: fotitoIcons) {
  const handleClick = () => {
    if (link) {
      window.location.href = link;
    }
  };

  return (
    <div
      class="cursor-pointer border-solid border-[1.8px] border-primary py-2 px-7 rounded-lg inline-flex items-center justify-center"
      onClick={handleClick}
    >
      <img class="w-6 h-6" src={path} alt="loginIcon" />
    </div>
  ) as HTMLElement;
}
