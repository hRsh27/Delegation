import { useState } from "react";
import { Users } from "lucide-react";
import { Combobox } from "../../components";
import { useAssignableUsersQuery } from "../tasks/hook";
import { TaskList } from "../tasks";

export const AdminTaskList = () => {
  const { data: users = [] } = useAssignableUsersQuery();
  const [userId, setUserId] = useState("");

  return (
    <TaskList
      title="Team delegations"
      userId={userId || undefined}
      toolbarExtra={(
        <Combobox
          value={userId}
          onChange={setUserId}
          options={users.map((u) => ({ value: u.id, label: `${u.firstName} ${u.lastName ?? ""}`.trim() }))}
          emptyOptionLabel="All people"
          label="Person"
          searchPlaceholder="Search people…"
          icon={Users}
          className="order-3 min-w-0 basis-full sm:order-none sm:w-44 sm:flex-none sm:basis-auto"
        />
      )}
    />
  );
};
