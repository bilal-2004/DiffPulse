import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import Login from "../pages/Login";
import { AuthError } from "../api/ApiError";
import { useAuth } from "../hooks/useAuth";

vi.mock("../hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

describe("TC-02: Wrong Login", () => {
  it("displays a generic error when the password is incorrect", async () => {
    const user = userEvent.setup();

    const mockLogin = vi.fn().mockRejectedValue(
      new AuthError("Incorrect password")
    );

    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login: mockLogin,
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <MemoryRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Login />
      </MemoryRouter>
    );

    const emailInput =
      screen.getByLabelText("Email address");

    const passwordInput =
      screen.getByLabelText("Password", {
        exact: true,
      });

    await user.type(
      emailInput,
      "maintainer@diffpulse.test"
    );

    await user.type(
      passwordInput,
      "WrongPassword123"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      })
    );

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent(
      "Invalid email or password."
    );

    expect(mockLogin).toHaveBeenCalledWith({
      email: "maintainer@diffpulse.test",
      password: "WrongPassword123",
    });

    expect(
      screen.queryByText("Incorrect password")
    ).not.toBeInTheDocument();

    expect(emailInput).toHaveAttribute(
      "aria-invalid",
      "false"
    );

    expect(passwordInput).toHaveAttribute(
      "aria-invalid",
      "false"
    );
  });
});