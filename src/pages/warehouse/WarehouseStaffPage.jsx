import usePageTitle from '../../hooks/usePageTitle';
import RosterView from '../../components/ops/RosterView';

/** Warehouse staff & shifts (Stitch "Warehouse Staff & Shift Roster"). Staff only see this warehouse. */
export default function WarehouseStaffPage() {
  usePageTitle('Warehouse Staff');
  return <RosterView location="warehouse" title="Staff & shifts" description="Floor staff see only the Gauteng warehouse. Only a Martify admin can change the manager." roles={['Receiving', 'Picker', 'Packer', 'Dispatch']} addLabel="Add floor staff" />;
}
