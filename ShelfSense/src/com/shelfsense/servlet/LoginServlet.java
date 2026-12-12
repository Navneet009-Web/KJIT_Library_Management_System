package com.shelfsense.servlet;

import com.shelfsense.exception.InvalidInputException;
import com.shelfsense.model.User;
import com.shelfsense.service.UserService;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;

/** Phase 4: server-side credential validation + HttpSession tracking. */
@WebServlet("/login")
public class LoginServlet extends HttpServlet {
    @Override protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        UserService svc = UserService.get(getServletContext().getRealPath("/WEB-INF/users.json"));
        try {
            User u = svc.authenticate(req.getParameter("username"), req.getParameter("password"));
            HttpSession session = req.getSession(true);
            session.setAttribute("user", u);
            res.sendRedirect("dashboard.jsp");
        } catch (InvalidInputException e) {
            req.setAttribute("error", e.getMessage());
            req.getRequestDispatcher("/index.jsp").forward(req, res);
        }
    }
}
