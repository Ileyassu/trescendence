export interface LoginButton {
  text?: string;
}

export function LoginBtn({ text }: LoginButton) {
  return (
    <button
      type="submit"
      class="w-full text-center py-2 rounded-lg text-primary font-semibold text-[17px] my-5 border-primary border-solid border bg-transparent cursor-pointer"
    >
      {text}
    </button>
  );
}
