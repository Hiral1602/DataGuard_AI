
type HeaderProps = {
  userName?: string;
};

function Header({ userName }: HeaderProps) {
  return (
    <header className="flex h-10 shrink-0 items-center justify-between bg-[#2d4d63] px-5 text-white">

      <h1 className="text-base font-bold tracking-wide">
        DataGuard AI
      </h1>

      {userName && (
        <span className="text-xs">
          {userName} | Account
        </span>
      )}

    </header>
  );
}

export default Header;
