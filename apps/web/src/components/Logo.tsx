import { Link } from "react-router";
export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="size-7" />
      <span>AI Marketing Studio</span>
    </Link>
  );
}
