import AdminAuth from "./components/AdminAuth";
import AdminNav from "./components/AdminNav";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminAuth>
      <div className="min-h-screen bg-paper">
        <AdminNav />
        <main className="ml-56 px-8 py-8">{children}</main>
      </div>
    </AdminAuth>
  );
}
