package com.shelfsense.servlet;

import com.shelfsense.exception.InvalidInputException;
import com.shelfsense.service.UserService;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;

/** Phase 4: process registration (GET shows form, POST registers). */
@WebServlet("/register")
public class RegisterServlet extends HttpServlet {
    @Override protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        req.getRequestDispatcher("/index.jsp").forward(req, res);
    }
    @Override protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        UserService svc = UserService.get(getServletContext().getRealPath("/WEB-INF/users.json"));
        try {
            svc.register(req.getParameter("username"), req.getParameter("password"), req.getParameter("role"));
            req.setAttribute("ok", "Account created. Please log in.");
        } catch (InvalidInputException e) {
            req.setAttribute("error", e.getMessage());
        }
        req.getRequestDispatcher("/index.jsp").forward(req, res);
    }
}
