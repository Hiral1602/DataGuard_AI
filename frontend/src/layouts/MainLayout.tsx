
import { Outlet } from "react-router-dom";

import Header from "../components/Header";
import Sidebar from "../components/Sidebar";

function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">

      <Header />

      <div className="flex flex-1">

        <Sidebar />

        <main className="min-w-0 flex-1 overflow-x-auto p-5">
          <Outlet />
        </main>

      </div>

    </div>
  );
}

export default MainLayout;
