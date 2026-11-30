import NextLink from "next/link";
import NextImage from "next/image";
import { cookies } from "next/headers";
import CartLink from "@/components/CartLink";
import LogoutButton from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/auth";

const customerLinks = [
  { href: "/customer/restaurants", label: "Home" },
  { href: "/customer/orders", label: "My orders" },
  { href: "/settings", label: "Settings" },
];

const adminLinks = [
  { href: "/admin/restaurants", label: "Restaurants" },
  { href: "/admin/categories", label: "Categories" },
];

export default async function Navbar() {
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const isAdmin = Boolean(cookieStore.get("admin_token"));

  // Pick which links to show
  const links = isAdmin ? adminLinks : user ? customerLinks : [];

  return (
    <header className="sticky top-0 z-50">
      <div className="h-1 flex">
        <div className="flex-1 bg-primary" />
        <div className="flex-1 bg-accent" />
      </div>
      <nav className="flex items-center px-10 py-3 bg-surface text-foreground border-b border-border shadow-sm">
        <NextLink href={isAdmin ? "/admin/restaurants" : "/"}>
          <NextImage src="/logo-light.svg" alt="Bon Manje Kreyol" width={200} height={50} className="h-10 w-auto dark:hidden" priority />
          <NextImage src="/logo-dark.svg" alt="Bon Manje Kreyol" width={200} height={50} className="h-10 w-auto hidden dark:block" priority />
        </NextLink>

        <div className="flex w-full items-center pl-20 gap-6 text-sm font-medium">
          {links.map((link) => (
            <NextLink key={link.href} href={link.href} className="hover:text-accent transition-colors">
              {link.label}
            </NextLink>
          ))}


          {isAdmin ? (
            <div className="flex items-center gap-3 ml-auto">
              <span>Hi, Admin</span>
              <LogoutButton />
            </div>
          ) : user ? (
            <div className="flex items-center gap-3 ml-auto">
              <span>Hi, {user.name}</span>
              {/* Only show the cart for customers */}
          {user && !isAdmin && <CartLink />}
              <LogoutButton />
            </div>
          ) : (
            <NextLink href="/" className="hover:text-accent transition-colors ml-auto">
              Log in
            </NextLink>
          )}
        </div>
      </nav>
    </header>
  );
}