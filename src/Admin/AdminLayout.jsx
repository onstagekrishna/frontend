import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { MdDashboard, MdHome } from "react-icons/md";
import { FaOpencart, FaCloudUploadAlt } from "react-icons/fa";
import { GiAquarius } from "react-icons/gi";
import { RiRefund2Fill } from "react-icons/ri";
import { LuListOrdered, LuLogOut } from "react-icons/lu";
import { setUser } from "../Redux/Slices/AuthSlice";
import "./admin.css";

export default function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear the client-side authentication state and return to the public home page.
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    dispatch(setUser({ user: null, token: null }));
    navigate("/", { replace: true });
  };

  return (
    <div className="adm-wrapper">
      <div className="adm-container">
        <aside className="adm-sidebar">
          <div className="adm-logo">
            <img
              src="https://pub-1cfbd62bb18344a08190c13684f63517.r2.dev/274/logo%20(1).png"
              alt="OnStage logo"
            />
          </div>

          <ul>
            <li>
              <NavLink to="/" end>
                <MdHome />
                <span>Home</span>
              </NavLink>
            </li>

            <li>
              <NavLink to="/admin/dashboard">
                <MdDashboard />
                <span>Dashboard</span>
              </NavLink>
            </li>

            <li>
              <NavLink to="/admin/orders">
                <FaOpencart />
                <span>Orders</span>
              </NavLink>
            </li>

            <li>
              <NavLink to="/admin/upload-file">
                <FaCloudUploadAlt />
                <span>Upload File</span>
              </NavLink>
            </li>

            <li>
              <NavLink to="/admin/user-queries">
                <GiAquarius />
                <span>User Queries</span>
              </NavLink>
            </li>

            <li>
              <NavLink to="/admin/update-orders">
                <LuListOrdered />
                <span>Update Orders</span>
              </NavLink>
            </li>

            <li>
              <NavLink to="/admin/refunded-order">
                <RiRefund2Fill />
                <span>Refund Orders</span>
              </NavLink>
            </li>

            <li>
              <button type="button" className="adm-logout" onClick={handleLogout}>
                <LuLogOut />
                <span>Logout</span>
              </button>
            </li>
          </ul>
        </aside>

        <main className="adm-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
