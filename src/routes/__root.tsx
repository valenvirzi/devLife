import * as React from "react";
import { Outlet, createRootRoute } from "@tanstack/react-router";
// import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import Header from "../components/Header";
import NavBar from "../components/NavBar";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  return (
    <React.Fragment>
      <Header />
      <Outlet />
      <NavBar />
      {/* <TanStackRouterDevtools position="bottom-right" /> */}
    </React.Fragment>
  );
}
