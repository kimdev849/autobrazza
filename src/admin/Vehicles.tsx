import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiDelete } from "../lib/api";

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiGet<any[]>("/api/vehicles?all=1")
      .then(setVehicles)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const remove = async (id: number) => {
    if (!confirm("Supprimer ce véhicule ?")) return;
    await apiDelete(`/api/vehicles/${id}`);
    load();
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading font-bold text-2xl text-[#252A30]">Véhicules</h1>
        <Link
          to="/admin/vehicules/nouveau"
          className="px-5 py-2.5 rounded-full bg-[#142D4E] text-white text-sm font-medium hover:bg-[#3478C7] transition-colors"
        >
          + Ajouter un véhicule
        </Link>
      </div>

      {loading ? (
        <div className="text-[#252A30]/50">Chargement…</div>
      ) : vehicles.length === 0 ? (
        <div className="text-[#252A30]/60">Aucun véhicule. Ajoutez-en un.</div>
      ) : (
        <div className="bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#F4F1EA] text-[#252A30]/60">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Véhicule</th>
                <th className="text-left px-4 py-3 font-medium">Année</th>
                <th className="text-left px-4 py-3 font-medium">Prix</th>
                <th className="text-left px-4 py-3 font-medium">Catégorie</th>
                <th className="text-left px-4 py-3 font-medium">Statut</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DED2]">
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-3 font-medium">{v.brand} {v.model}</td>
                  <td className="px-4 py-3">{v.year}</td>
                  <td className="px-4 py-3">{new Intl.NumberFormat("fr-FR").format(v.price)} FCFA</td>
                  <td className="px-4 py-3">{v.category}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      v.status === "published" ? "bg-green-50 text-green-700" :
                      v.status === "sold" ? "bg-gray-100 text-gray-500" :
                      "bg-amber-50 text-amber-700"
                    }`}>
                      {v.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <Link to={`/admin/vehicules/${v.id}`} className="text-[#3478C7] hover:underline">
                      Modifier
                    </Link>
                    <button onClick={() => remove(v.id)} className="text-red-600 hover:underline">
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}