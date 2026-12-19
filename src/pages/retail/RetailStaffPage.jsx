import usePageTitle from '../../hooks/usePageTitle';
import RosterView from '../../components/ops/RosterView';

/** Retail Point staff accounts (Stitch "Retail Point Staff Accounts"). */
export default function RetailStaffPage() {
  usePageTitle('Retail Point Staff');
  return <RosterView location="retail" title="Staff accounts" description="Every collection and return is recorded against the clerk who handled it, so each person needs their own sign-in." roles={['Desk clerk']} addLabel="Add desk clerk" />;
}
