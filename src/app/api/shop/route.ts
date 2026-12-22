import { getActor, handle } from "@/server/http";
import { viewFor } from "@/server/store";

export const GET = (request: Request) => handle(() => viewFor(getActor(request)));
