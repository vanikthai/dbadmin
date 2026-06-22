document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = document.getElementById("username")?.value.trim();
    const password = document.getElementById("password")?.value;

    if (!username || !password) {
      alert("กรุณากรอก username และ password");
      return;
    }

    try {
      const res = await fetch("/admin/register", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          username,
          password,
        }),
      });

      const contentType = res.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error("Invalid server response");
      }

      const result = await res.json();

      if (!res.ok || !result.ok) {
        alert(result.message || "Register failed");
        return;
      }

      console.log("Register success:", result);

      // สมัครสำเร็จ → ไป login
      window.location.replace("/admin/login");
    } catch (err) {
      console.error("Register error:", err.message);
      alert("Server error");
    }
  });
});
