package com.shelfsense;

import com.shelfsense.exception.InvalidInputException;
import com.shelfsense.model.User;
import com.shelfsense.service.UserService;
import java.util.Scanner;

/** Console demo for Phases 1-2 (run without a server). */
public class Main {
    public static void main(String[] args) {
        UserService svc = UserService.get("web/data/users.json");
        Scanner sc = new Scanner(System.in);
        System.out.println("=== Shelf Sense Library ===\n1) Register  2) Login");
        int c = Integer.parseInt(sc.nextLine().trim());
        System.out.print("Username: "); String u = sc.nextLine();
        System.out.print("Password: "); String p = sc.nextLine();
        try {
            User user = (c == 1) ? svc.register(u, p, "MCA Student") : svc.authenticate(u, p);
            System.out.println((c == 1 ? "Registered: " : "Welcome, ") + user.getUsername());
        } catch (InvalidInputException e) {
            System.out.println("Error: " + e.getMessage());
        }
    }
}
