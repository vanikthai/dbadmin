document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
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
      const res = await fetch("/admin/login", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
        }),
      });

      // ถ้า server redirect
      if (res.redirected) {
        window.location.href = res.url;
        return;
      }

      // ถ้าเป็น JSON
      const contentType = res.headers.get("content-type") || "";

      if (contentType.includes("application/json")) {
        const result = await res.json();

        if (!res.ok || !result.ok) {
          alert(result.message || "Login failed");
          return;
        }

        if (result.redirect) {
          window.location.href = result.redirect;
          return;
        }
      }

      // fallback redirect
      window.location.href = "/admin";
    } catch (err) {
      console.error("Login error:", err.message);
      alert("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  });
});
