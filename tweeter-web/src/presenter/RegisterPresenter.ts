import { UserProfile } from "tweeter-shared";
import UserService from "../model/service/UserService";
import { LoadingView, Presenter } from "./Presenter";
import { serverFacade, ServerFacade } from "../lib/ServerFacade";

export interface RegisterView extends LoadingView {
  registerSuccess: (user: UserProfile, rememberMe: boolean) => void;
}

export class RegisterPresenter extends Presenter<RegisterView> {
  private userService: UserService;

  public constructor(view: RegisterView, facade: ServerFacade = serverFacade) {
    super(view);
    this.userService = new UserService(facade);
  }

  public processImageFile(file: File): void {
    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(file.type)) {
      throw new Error("Choose a JPEG, PNG, or WebP image");
    }

    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      throw new Error("Image must be no larger than 5 MB");
    }
  }

  public async doRegister(
    firstName: string,
    lastName: string,
    alias: string,
    password: string,
    imageFile: File,
    rememberMe: boolean
  ) {
    try {
      this.view.setLoading(true);

      const user = await this.register(
        firstName,
        lastName,
        alias,
        password,
        imageFile
      );

      this.view.registerSuccess(user, rememberMe);
    } catch (error) {
      this.view.displayErrorMessage(`Failed to register user because of exception: ${error}`);
    } finally {
      this.view.setLoading(false);
    }
  }

  private async register(
    firstName: string,
    lastName: string,
    alias: string,
    password: string,
    imageFile: File
  ): Promise<UserProfile> {
    const imageKey = await this.userService.uploadImage(imageFile);
    const user = await this.userService.register(firstName, lastName, alias, password, imageKey);

    if (user === null) {
      throw new Error("Invalid registration");
    }

    return user;
  }
}
