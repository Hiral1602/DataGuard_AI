
import { Outlet } from "react-router-dom";
import Header from "../components/Header";

function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">

      <Header />

      <main className="flex flex-1 items-center justify-center p-5">

        <div className="w-full max-w-sm rounded-sm border border-[#cbd5e1] bg-[#f4f8fb] p-6">

          <Outlet />

        </div>

      </main>

    </div>
  );
}

export default AuthLayout;
