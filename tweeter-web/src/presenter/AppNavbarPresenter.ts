import UserService from "../model/service/UserService";
import { MessageView, Presenter } from "./Presenter";
import { serverFacade, ServerFacade } from "../lib/ServerFacade";
import { friendlyErrorMessage } from "../lib/friendlyErrorMessage";

export interface AppNavbarView extends MessageView {
  logoutSuccess: () => void;
}

export class AppNavbarPresenter extends Presenter<AppNavbarView> {
  private _userService: UserService;

  public constructor(view: AppNavbarView, facade: ServerFacade = serverFacade) {
    super(view);
    this._userService = new UserService(facade);
  }

  public get userService(): UserService {
    return this._userService;
  }

  public async logOut() {
    const loggingOutToastId = this.view.displayInfoMessage("Logging Out...", 0);

    try {
      await this.logout();

      this.view.deleteMessage(loggingOutToastId);
      this.view.logoutSuccess();
    } catch (error) {
      this.view.displayErrorMessage(
        friendlyErrorMessage(error, "We couldn't sign you out. Please try again.")
      );
    }
  }

  private async logout() {
    await this.userService.logout();
  }
}
