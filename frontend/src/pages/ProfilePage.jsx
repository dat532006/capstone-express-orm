import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../api/client.js";
import { useAuth } from "../auth/auth-context.js";
import { Avatar } from "../components/Avatar.jsx";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { ImageGrid } from "../components/ImageGrid.jsx";
import { EmptyMessage } from "../components/Status.jsx";
import { usePagedList } from "../hooks/usePagedList.js";

function SavedImages() {
  const list = usePagedList("/users/me/saved-images", "hinh_id");
  return <ImageGrid list={list} empty={<EmptyMessage>Bạn chưa lưu ảnh nào.</EmptyMessage>} />;
}

function CreatedImages() {
  const list = usePagedList("/users/me/created-images", "hinh_id");
  const [deleting, setDeleting] = useState(null);

  const remove = async () => {
    await api.delete(`/images/${deleting.hinh_id}`);
    list.remove(deleting.hinh_id);
    setDeleting(null);
  };

  return (
    <>
      <ImageGrid
        list={list}
        onDelete={setDeleting}
        empty={<EmptyMessage>Bạn chưa tạo ảnh nào.</EmptyMessage>}
      />
      {deleting && (
        <ConfirmDialog
          title="Xóa ảnh này?"
          description={`“${deleting.ten_hinh}” cùng bình luận và lượt lưu sẽ bị xóa vĩnh viễn.`}
          confirmLabel="Xóa ảnh"
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const showSaved = params.get("tab") === "saved";

  return (
    <>
      <title>{`${user.ho_ten} | My Picture`}</title>
      <section className="profile">
        <Avatar user={user} size={120} />
        <h1>{user.ho_ten}</h1>
        <p>{user.email}</p>
        <Link to="/profile/edit" className="button">
          Chỉnh sửa hồ sơ
        </Link>
      </section>
      <div className="tabs">
        <nav className="tabs__list" aria-label="Ảnh của tôi">
          <Link to="/profile" aria-current={showSaved ? undefined : "page"}>
            Đã tạo
          </Link>
          <Link to="/profile?tab=saved" aria-current={showSaved ? "page" : undefined}>
            Đã lưu
          </Link>
        </nav>
        <Link to="/create" className="icon-button tabs__add" aria-label="Thêm ảnh">
          +
        </Link>
      </div>
      {showSaved ? <SavedImages /> : <CreatedImages />}
    </>
  );
}
