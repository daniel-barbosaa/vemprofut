import { QUERY_CACHE_KEYS } from "@/app/constant/query-cache-keys";
import { useAuth } from "@/app/hooks/use-auth";
import { useUpdatePelada } from "@/app/hooks/use-update-pelada";
import { summarieService } from "@/app/services/summaries";
import { usePeladaStore } from "@/store/pelada/pelada.store";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export function useHomeController() {
  const { user } = useAuth();
  const { pelada, clearPelada } = usePeladaStore();
  const { mutateAsync: updatePelada } = useUpdatePelada();
  const queryClient = useQueryClient();

  async function finishPelada() {
    if (!user || !pelada) return;

    try {
      if (pelada.matches.length > 0) {
        const { error } = await summarieService.create(user.id, pelada);

        if (error) {
          toast.error("Não foi possível salvar a pelada, tente novamente!");
          return;
        }
      }

      await updatePelada({
        pelada,
        options: { status: "finished" },
      });

      queryClient.setQueryData([QUERY_CACHE_KEYS.pelada, user?.id], null);

      clearPelada();

      toast.success("Pelada finalizada");
    } catch {
      toast.error("Não foi possível finalizar a pelada, tente novamente!");
    }
  }

  return { finishPelada };
}
