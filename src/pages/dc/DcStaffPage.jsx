import usePageTitle from '../../hooks/usePageTitle';
import RosterView from '../../components/ops/RosterView';

/** DC staff & stations (Stitch "DC Staff & Sortation Roster"). */
export default function DcStaffPage() {
  usePageTitle('DC Staff');
  return <RosterView location="dc" title="Staff & stations" description="DC staff see only the Johannesburg DC. Only a Martify admin can change the manager." roles={['Inbound scanner', 'Sorter', 'Returns inspector', 'Dispatch']} addLabel="Add DC staff" />;
}
