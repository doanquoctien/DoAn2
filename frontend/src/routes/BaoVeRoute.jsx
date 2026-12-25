import { Navigate } from 'react-router-dom';
import { use_xac_thuc } from '../hooks/use_xac_thuc';

export default function BaoVeRoute({ vai_tro_cho_phep, children }) {
  const { da_dang_nhap, nguoi_dung } = use_xac_thuc();

  if (!da_dang_nhap) {
    return <Navigate to="/dang-nhap" replace />;
  }

  if (vai_tro_cho_phep && !vai_tro_cho_phep.includes(nguoi_dung.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
