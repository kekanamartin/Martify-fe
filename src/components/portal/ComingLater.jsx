import PropTypes from 'prop-types';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import AccountPage from './PortalPage';
import usePageTitle from '../../hooks/usePageTitle';

/** A screen that is planned for Module 4. It shows no sample money, order or return data. */
export default function ComingLater({ title, description, what }) {
  usePageTitle(title);
  return (
    <AccountPage title={title} description={description}>
      <EmptyState icon="schedule" title="Coming later (Module 4)" action={<Button to="/account/tickets/new">Create a support ticket</Button>}>
        {what}
      </EmptyState>
    </AccountPage>
  );
}

ComingLater.propTypes = { title: PropTypes.string.isRequired, description: PropTypes.string, what: PropTypes.string.isRequired };
