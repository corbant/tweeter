import { UserSummary } from "tweeter-shared";
import { useUserNavigation } from "../../userNavigation";
import { Link } from "react-router-dom";
import { formatAlias } from "../../lib/alias";

interface Props {
  user: UserSummary;
  featurePath: string;
  children?: React.ReactNode;
}

const UserSummaryLayout = (props: Props) => {
  const { navigateToUser } = useUserNavigation(props.featurePath);
  const formattedAlias = formatAlias(props.user.alias);
  return (
    <div className="col bg-light mx-0 px-0">
      <div className="container px-0">
        <div className="row mx-0 px-0">
          <div className="col-auto p-3">
            <img src={props.user.imageUrl} className="img-fluid" width="80" alt="Posting user" />
          </div>
          <div className="col">
            <h2>
              <b>
                {props.user.firstName} {props.user.lastName}
              </b>{" "}
              -{" "}
              <Link to={`${props.featurePath}/${formattedAlias}`} onClick={navigateToUser}>
                {formattedAlias}
              </Link>
            </h2>
            {props.children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserSummaryLayout;
